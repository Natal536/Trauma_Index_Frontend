import { NavLink, Outlet } from "react-router-dom";
import { COLORS } from "../../utils/constants";

// Base of the data exploration section: navigation between the domains,
// and the chosen domain's page below it (nested routes in App.tsx).
// A new domain needs an entry here and a nested <Route> with the same path.
const DOMAINS = [
  { path: "road-accidents", label: "תאונות דרכים" },
  { path: "crimes", label: "פשיעה" },
];

const Explore = () => {
  return (
    <>
      <nav aria-label="תחומי חקירה" className="flex flex-wrap gap-2 px-7 py-3">
        {DOMAINS.map((domain) => (
          <NavLink
            key={domain.path}
            to={domain.path}
            className="rounded-full border border-[#D9E0EA] px-4 py-2 text-sm font-semibold"
            style={({ isActive }) => ({
              backgroundColor: isActive ? COLORS.blue500 : "white",
              color: isActive ? "white" : COLORS.blue800,
            })}
          >
            {domain.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </>
  );
};

export default Explore;
