import { Outlet } from "react-router-dom";

import MitraNavbar from "../Components/Mitra/MitraNavbar";
import MitraFooter from "../Components/Mitra/MitraFooter";

export default function MitraLayout() {
  return (
    <div className="min-h-screen bg-[#FCFAF5] text-[#35485E]">
      <MitraNavbar />

      <main>
        <Outlet />
      </main>

      <MitraFooter />
    </div>
  );
}
