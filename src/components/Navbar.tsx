import { NavLink } from 'react-router-dom';
import { COLORS } from '../utils/constants';

const links: { to: string; label: string }[] = [
  { to: '/', label: 'דף הבית' },
  { to: '/stories', label: 'סיפור הנתונים' },
  { to: '/explore', label: 'חקירת נתונים' },
  { to: '/sources', label: 'מקורות ומתודולוגיה' },
];

const Navbar = () => {
  return (
    <nav
      className='sticky top-0 z-50 flex h-16 w-full px-40 items-center justify-between text-white'
      style={{ backgroundColor: COLORS.blue800 }}
    >
      <div className='flex flex-col'>
        <span className='text-xl font-medium'>מחוון הטראומה - ישראל</span>
        <span className='text-sm' style={{ color: COLORS.grey400 }}>מדדי השפעת טראומה על החברה הישראלית</span>
      </div>

      <ul className='flex gap-2'>
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              className={({ isActive }: { isActive: boolean }) =>
                `grid justify-items-center rounded-full px-4 py-2 ${
                  isActive ? 'font-bold' : 'hover:bg-white/10'
                }`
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
