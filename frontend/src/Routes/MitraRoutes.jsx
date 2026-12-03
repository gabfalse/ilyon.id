import { Routes, Route } from "react-router-dom";

import MitraLayout from "../Layouts/MitraLayout";
import MitraHome from "../Pages/Mitra/MitraHome";
import MitraDetail from "../Pages/Mitra/MitraDetail";
import MitraFAQ from "../Pages/Mitra/MitraFAQ";

export default function MitraRoutes() {
  return (
    <Routes>
      <Route element={<MitraLayout />}>
        <Route index element={<MitraHome />} />
        <Route path=":slug" element={<MitraDetail />} />
        <Route path="faq" element={<MitraFAQ />} />
      </Route>
    </Routes>
  );
}
