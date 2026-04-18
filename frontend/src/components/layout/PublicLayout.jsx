import Navbar from "../Navbar";
import Footer from "../Footer";

// Wrap all public pages with this layout
// Usage in App.jsx:
//   <Route element={<PublicLayout />}>
//     <Route path="/" element={<Home />} />
//     <Route path="/about" element={<About />} />
//   </Route>

import { Outlet } from "react-router-dom";

export default function PublicLayout() {
  return (
    <div className="bg-[#080c14]">
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}
