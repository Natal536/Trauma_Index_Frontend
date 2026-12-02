import { NavLink } from 'react-router-dom';
import { COLORS, NAV_LINKS } from '../utils/constants';
import { GiSprout } from 'react-icons/gi';

const Navbar = () => {
  return (
    <nav
      className='hidden md:flex sticky top-0 z-50 h-20 w-full xl:px-40 items-center justify-between text-white'
      style={{ backgroundColor: COLORS.blue800 }}
    >
      <div className='flex'>
        <div className='flex flex-col justify-center items-center mx-2 px-2 border-l-2'>
          <GiSprout color={COLORS.blue500} size={30} />
          <span className='text-xs'>נט"ל</span>
          <span className='text-xs' style={{ color: COLORS.grey400 }}>
            NATAL
          </span>
        </div>
        <div className='hidden lg:flex flex-col justify-center '>
          <span className='text-xl font-medium'>מחוון הטראומה - ישראל</span>
          <span className='text-sm' style={{ color: COLORS.grey400 }}>
            מדדי השפעת טראומה על החברה הישראלית
          </span>
        </div>
      </div>

      <ul className='flex gap-2'>
        {NAV_LINKS.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              className={({ isActive }: { isActive: boolean }) =>
                `grid justify-items-center rounded-full px-4 py-2 ${isActive ? 'font-bold' : 'hover:bg-white/10'}`
              }
              style={({ isActive }) => ({
                backgroundColor: isActive ? COLORS.blue500 : undefined,
                color: isActive ? 'white' : COLORS.grey400,
              })}
            >
              <span className='col-start-1 row-start-1'>{link.label}</span>
              {/* Hidden bold copy: keeps the link as wide as its bold text */}
              <span className='invisible col-start-1 row-start-1 font-bold'>{link.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default Navbar;
