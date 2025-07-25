"use client";
import { useRef, useState } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
// Remove import { FixedSizeList as List } from 'react-window';

const getFileId = (file: File) => `${file.name}-${file.lastModified}`;

export default function PDFMergePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [thumbnails, setThumbnails] = useState<string[]>([]); // One thumbnail per file
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [rotations, setRotations] = useState<number[]>([]); // Rotation for each file

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    setFiles(selected);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setThumbnails([]);
    setRotations(selected.map(() => 0)); // Default rotation 0 for each file
    // Generate thumbnails for each file
    const newThumbnails: string[] = [];
    for (const file of selected) {
      const formData = new FormData();
      formData.append("file", file);
      try {
        const response = await fetch("http://127.0.0.1:8000/pdf/thumbnail", {
          method: "POST",
          body: formData,
        });
        if (response.ok) {
          const blob = await response.blob();
          newThumbnails.push(URL.createObjectURL(blob));
        } else {
          newThumbnails.push("");
        }
      } catch (err) {
        newThumbnails.push("");
      }
    }
    setThumbnails(newThumbnails);
  };

  const handleClear = () => {
    setFiles([]);
    setResultUrl(null);
    setError(null);
    setSuccess(false);
    setThumbnails([]);
    setRotations([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDelete = (idx: number) => {
    setFiles(files.filter((_, i) => i !== idx));
    setThumbnails(thumbnails.filter((_, i) => i !== idx));
    setRotations(rotations.filter((_, i) => i !== idx));
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const reorderedFiles = Array.from(files);
    const [removed] = reorderedFiles.splice(result.source.index, 1);
    reorderedFiles.splice(result.destination.index, 0, removed);
    setFiles(reorderedFiles);
    // Reorder thumbnails to match
    const newThumbs = Array.from(thumbnails);
    const [thumbRemoved] = newThumbs.splice(result.source.index, 1);
    newThumbs.splice(result.destination.index, 0, thumbRemoved);
    setThumbnails(newThumbs);
    // Reorder rotations to match
    const newRotations = Array.from(rotations);
    const [rotRemoved] = newRotations.splice(result.source.index, 1);
    newRotations.splice(result.destination.index, 0, rotRemoved);
    setRotations(newRotations);
  };

  const handleRotationChange = (idx: number, value: number) => {
    setRotations((prev) => prev.map((rot, i) => (i === idx ? value : rot)));
  };

  const handleMerge = async () => {
    if (!files || files.length < 2) return;
    setLoading(true);
    setError(null);
    setSuccess(false);
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });
    // Add the selected rotation for each file
    rotations.forEach((rot) => {
      formData.append("rotations", String(rot));
    });
    try {
      const response = await fetch("http://127.0.0.1:8000/pdf/merge", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Merge failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setResultUrl(url);
      setSuccess(true);
    } catch (err) {
      setError("Failed to merge PDFs. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8 w-full max-w-2xl flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-10 text-gray-900 dark:text-white">Document Editor - Merge PDFs</h1>
        <input
          id="pdf-upload"
          type="file"
          accept=".pdf,application/pdf"
          multiple
          onChange={handleFileChange}
          className="mb-4 block w-full text-sm text-gray-700 dark:text-gray-200 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-gray-800 file:text-blue-700 dark:file:text-blue-200 hover:file:bg-blue-100 dark:hover:file:bg-gray-700"
          ref={fileInputRef}
        />
        {files.length > 0 && (
          <div className="mb-4 w-full">
            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId="pdf-list">
                {(provided) => (
                  <ul
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="flex flex-wrap gap-4 justify-center"
                  >
                    {files.map((file, index) => (
                      <Draggable key={file.name} draggableId={file.name} index={index}>
                        {(provided, snapshot) => (
                          <li
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="flex flex-col items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-2 shadow w-24 relative"
                          >
                            {/* Rotation icon button (top-left) */}
                            <button
                              className="absolute top-1 left-1 z-20 bg-blue-500 bg-opacity-80 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-blue-700 transition-all duration-200 shadow"
                              onClick={() => handleRotationChange(index, (rotations[index] + 90) % 360)}
                              type="button"
                              aria-label={`Rotate ${rotations[index] + 90 > 270 ? 0 : rotations[index] + 90} degrees`}
                              title={`Rotate: ${rotations[index]}°`}
                              style={{ transform: `rotate(${rotations[index]}deg)` }}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="w-4 h-4"
                              >
                                <path fillRule="evenodd" d="M10 2a8 8 0 1 0 8 8h-1.5a6.5 6.5 0 1 1-1.9-4.6l-1.1 1.1A.75.75 0 0 0 15 8.75V4.5a.5.5 0 0 0-.5-.5h-4.25a.75.75 0 0 0-.53 1.28l1.1 1.1A8 8 0 0 0 10 2z" clipRule="evenodd" />
                              </svg>
                            </button>
                            {/* Delete button */}
                            <button
                              className="absolute top-1 right-1 z-20 bg-red-500 bg-opacity-70 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-opacity-100 hover:bg-red-700 transition-all duration-200 shadow"
                              onClick={() => handleDelete(index)}
                              type="button"
                              aria-label="Remove PDF"
                            >
                              &times;
                            </button>
                            {thumbnails[index] && (
                              <div className="relative w-16 h-20 mb-1">
                                <img
                                  src={thumbnails[index]}
                                  alt={file.name}
                                  className="w-16 h-20 object-contain rounded border transition-transform duration-300"
                                  style={{ transform: `rotate(${rotations[index]}deg)` }}
                                />
                                {/* Rotation overlay removed */}
                              </div>
                            )}
                            <span className="truncate text-xs text-center max-w-[80px]">{file.name}</span>
                            <svg className="h-4 w-4 text-gray-400 cursor-move mt-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                          </li>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </ul>
                )}
              </Droppable>
            </DragDropContext>
          </div>
        )}
        <div className="flex gap-4 w-full">
          <button
            className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 transition"
            onClick={handleMerge}
            disabled={files.length < 2 || loading}
          >
            {loading ? "Merging..." : "Merge"}
          </button>
          <button
            className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-xl font-semibold shadow hover:bg-gray-300 dark:hover:bg-gray-800 transition"
            onClick={handleClear}
            disabled={files.length === 0 || loading}
            type="button"
          >
            Clear
          </button>
        </div>
        {error && (
          <div className="mt-4 text-red-600 text-sm font-medium">{error}</div>
        )}
        {success && resultUrl && (
          <div className="mt-4 text-green-700 text-sm font-medium">
            Merge successful! <a href={resultUrl} download="merged.pdf" className="underline">Download Merged PDF</a>
          </div>
        )}
      </div>
    </main>
  );
} 