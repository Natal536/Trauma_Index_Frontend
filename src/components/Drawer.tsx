import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { COLORS, NAV_LINKS } from '../utils/constants';
import { GiHamburgerMenu, GiCancel } from 'react-icons/gi';

const Drawer = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className='block md:hidden text-white px-4' style={{ backgroundColor: COLORS.blue800 }}>
      <div className='flex justify-between items-center'>
        <button onClick={() => setOpen(true)}>
          <GiHamburgerMenu size={30} />
        </button>

        <div className='flex flex-col'>
          <span className='text-xl font-medium'>מחוון הטראומה - ישראל</span>
          <span className='text-sm' style={{ color: COLORS.grey400 }}>
            מדדי השפעת טראומה על החברה הישראלית
          </span>
        </div>
      </div>

      {/* Backdrop: click anywhere outside the panel to close */}
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Panel: always rendered, slid off-screen when closed */}
      <aside
        aria-hidden={!open}
        className={`fixed inset-y-0 inset-s-0 z-50 w-64 text-white transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
        }`}
        style={{ backgroundColor: COLORS.blue800 }}
      >
        <div className='p-4'>
          <button onClick={() => setOpen(false)} aria-label='Close menu'>
            <GiCancel size={24} />
          </button>
        </div>

        <ul className='flex flex-col'>
          {NAV_LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                onClick={() => setOpen(false)}
                className={({ isActive }: { isActive: boolean }) =>
                  `block w-full px-4 py-3 ${isActive ? 'font-bold' : 'hover:bg-white/10'}`
                }
                style={({ isActive }: { isActive: boolean }) => ({
                  backgroundColor: isActive ? COLORS.blue500 : undefined,
                  color: isActive ? 'white' : COLORS.grey400,
                })}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
};

export default Drawer;
