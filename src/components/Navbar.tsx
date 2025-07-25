"use client";
import Link from "next/link";
import { FaFilePdf } from "react-icons/fa";
import ThemeToggle from "./ThemeToggle";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();
  const isImageRoute = pathname.startsWith("/image");
  const navClass = isImageRoute
    ? "sticky top-0 z-50 w-full bg-gradient-to-r from-green-600 via-green-700 to-green-800 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 shadow-lg text-white flex items-center px-6 py-3 mb-8"
    : "sticky top-0 z-50 w-full bg-gradient-to-r from-blue-700 via-blue-800 to-blue-900 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 shadow-lg text-white flex items-center px-6 py-3 mb-8";
  return (
    <nav className={navClass}>
      <Link href="/" className="flex items-center group focus:outline-none" aria-label="Go to home">
        <FaFilePdf className="w-7 h-7 mr-3 text-red-200 drop-shadow group-hover:text-red-300 transition-colors duration-200" />
        <span className="text-2xl font-bold tracking-tight group-hover:text-blue-200 transition-colors duration-200 cursor-pointer select-none">
          Doc Editor
        </span>
      </Link>
      <ThemeToggle />
    </nav>
  );
} 