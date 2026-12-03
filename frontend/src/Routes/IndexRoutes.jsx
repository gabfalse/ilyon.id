import { BrowserRouter, useRoutes } from "react-router-dom";

import PublicRoutes from "./PublicRoutes";
import AuthRoutes from "./AuthRoutes";
import PlatformRoutes from "./PlatformRoutes";
import AdminRoutes from "./AdminRoutes";
import BranchRoutes from "./BranchRoutes";
import TutorRoutes from "./TutorRoutes";
import UserRoutes from "./UserRoutes";
import MitraRoutes from "./MitraRoutes";

import Unauthorized from "../Pages/Unauthorized";
import NotFound from "../Pages/NotFound";

function RouteList() {
  const routes = useRoutes([
    // Halaman autentikasi
    {
      path: "/auth/*",
      element: <AuthRoutes />,
    },

    // Halaman khusus Administrator Platform
    {
      path: "/platform/*",
      element: <PlatformRoutes />,
    },

    // Halaman khusus Super Admin Organisasi
    {
      path: "/admin/*",
      element: <AdminRoutes />,
    },

    // Halaman khusus Admin Cabang
    {
      path: "/branch/*",
      element: <BranchRoutes />,
    },

    // Halaman khusus Tutor
    {
      path: "/tutor/*",
      element: <TutorRoutes />,
    },

    // Seluruh layanan akun USER
    {
      path: "/user/*",
      element: <UserRoutes />,
    },

    // Halaman akses ditolak
    {
      path: "/unauthorized",
      element: <Unauthorized />,
    },

    // Halaman publik
    {
      path: "/*",
      element: <PublicRoutes />,
    },
    // Halaman Mita
    {
      path: "/mitra/*",
      element: <MitraRoutes />,
    },

    // Halaman tidak ditemukan
    {
      path: "*",
      element: <NotFound />,
    },
  ]);

  return routes;
}

export default function IndexRoutes() {
  return (
    <BrowserRouter>
      <RouteList />
    </BrowserRouter>
  );
}
