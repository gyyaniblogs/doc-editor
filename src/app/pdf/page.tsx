"use client";
import { useRouter } from "next/navigation";
import { FaFilePdf, FaCompress, FaCut, FaFileExport, FaThList, FaSort, FaPlus, FaTint, FaSyncAlt, FaLock, FaUnlock, FaRegFileAlt, FaInfoCircle } from "react-icons/fa";

const pdfTools = [
  { name: "Merge PDFs", path: "/pdf/merge", icon: <FaPlus className="w-6 h-6" /> },
  { name: "Split PDF", path: "/pdf/split", icon: <FaCut className="w-6 h-6" /> },
  { name: "Compress PDF", path: "/pdf/compress", icon: <FaCompress className="w-6 h-6" /> },
  { name: "Extract Pages", path: "/pdf/extract", icon: <FaFileExport className="w-6 h-6" /> },
  { name: "Rearrange Pages", path: "/pdf/rearrange", icon: <FaSort className="w-6 h-6" /> },
  { name: "Convert to PDF", path: "/pdf/convert", icon: <FaFilePdf className="w-6 h-6" /> },
  { name: "Watermark PDF", path: "/pdf/watermark", icon: <FaTint className="w-6 h-6" /> },
  { name: "Rotate PDF", path: "/pdf/rotate", icon: <FaSyncAlt className="w-6 h-6" /> },
  { name: "Encrypt PDF", path: "/pdf/encrypt", icon: <FaLock className="w-6 h-6" /> },
  { name: "Unlock PDF", path: "/pdf/unlock", icon: <FaUnlock className="w-6 h-6" /> },
  { name: "PDF to Text (OCR)", path: "/pdf/ocr", icon: <FaRegFileAlt className="w-6 h-6" /> },
  { name: "PDF Metadata", path: "/pdf/metadata", icon: <FaInfoCircle className="w-6 h-6" /> },
];

export default function PDFToolsPage() {
  const router = useRouter();
  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="w-full max-w-lg bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900 dark:text-white">PDF Tools</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-300 text-center">Powerful PDF editing and conversion features, all in one place.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          {pdfTools.map((tool) => (
            <button
              key={tool.path}
              className="flex items-center gap-4 px-6 py-4 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-lg font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 hover:scale-105 transition-transform duration-150"
              onClick={() => router.push(tool.path)}
            >
              {tool.icon} {tool.name}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
} 