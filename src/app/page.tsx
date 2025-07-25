"use client";
import { useRouter } from "next/navigation";
import { FaFilePdf, FaImage } from "react-icons/fa";

export default function Home() {
  const router = useRouter();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="w-full max-w-lg bg-white/80 dark:bg-gray-900/80 rounded-2xl shadow-xl flex flex-col items-center p-10">
        <h1 className="text-4xl font-extrabold mb-3 text-gray-900 dark:text-white">Document Tools</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-300 text-center">All-in-one PDF and image editing suite. Fast, easy, and privacy-friendly.</p>
        <div className="flex flex-col sm:flex-row gap-6 w-full justify-center">
          <button
            className="flex-1 flex items-center justify-center gap-3 px-8 py-4 bg-blue-600 dark:bg-blue-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-blue-700 dark:hover:bg-blue-900 hover:scale-105 transition-transform duration-150"
            onClick={() => router.push("/pdf")}
          >
            <FaFilePdf className="w-7 h-7" /> PDF Tools
          </button>
          <button
            className="flex-1 flex items-center justify-center gap-3 px-8 py-4 bg-green-600 dark:bg-green-800 text-white rounded-lg text-xl font-semibold shadow hover:bg-green-700 dark:hover:bg-green-900 hover:scale-105 transition-transform duration-150"
            onClick={() => router.push("/image")}
          >
            <FaImage className="w-7 h-7" /> Image Tools
          </button>
        </div>
      </div>
    </main>
  );
}
