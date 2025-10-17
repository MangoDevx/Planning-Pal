"use client";

import { usePathname } from "next/navigation";
import Navbar from "./Navbar";

export default function Header() {
  const pathname = usePathname();
  const centerNav = pathname === "/login";

  return (
    <div className="site-container">
      <div className={centerNav ? "flex justify-center pt-4" : "pt-4"}>
        <Navbar />
      </div>
    </div>
  );
}
