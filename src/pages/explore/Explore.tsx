import { Outlet, useLocation } from 'react-router-dom';
import ImageLinkCard from '../../components/ImageLinkCard';
import roadAccidentImage from '../../assets/images/road-accident.webp';
import crimeImage from '../../assets/images/crime.webp';
import divorceImage from '../../assets/images/divorce.webp';

// Base of the data exploration section: navigation between the domains,
// and the chosen domain's page below it (nested routes in App.tsx).
// A new domain needs an entry here and a nested <Route> with the same path.
const DOMAINS = [
  {
    path: 'road-accidents',
    label: 'תאונות דרכים',
    description: 'תאונות דרכים עם נפגעים בישראל, לפי חומרה, מחוז ויישוב, ומה השתנה מאז 7 באוקטובר.',
    image: roadAccidentImage,
  },
  {
    path: 'crimes',
    label: 'פשיעה',
    description: 'מגמות בפשיעה ובעבירות לאורך זמן, לפי סוג עבירה ואזור.',
    image: crimeImage,
  },
  {
    path: 'divorces',
    label: 'גירושין',
    description: 'מגמות בגירושין לאורך זמן והשוואה בין התקופה שלפני 7 באוקטובר לאחריו.',
    image: divorceImage,
  },
];

const Explore = () => {
  // Listen to the url: "/explore" shows the domain list, "/explore/<domain>" renders that page
  const { pathname } = useLocation();
  const isDomainPage = DOMAINS.some((domain) => pathname.replace(/\/$/, '').endsWith(`/explore/${domain.path}`));

  return (
    <>
      {isDomainPage ? (
        <Outlet />
      ) : (
        <main className='mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-7 pt-5 pb-10 text-[#14233F]'>
          <h1 className='text-[34px] font-extrabold text-[#13284A]'>חקירת נתונים</h1>
          <p className='text-[15px] text-[#4A5872]'>בחרו תחום כדי לחקור את הנתונים לאורך זמן</p>
          <div className='grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5'>
            {DOMAINS.map((domain) => (
              <ImageLinkCard
                key={domain.path}
                to={domain.path}
                title={domain.label}
                description={domain.description}
                image={domain.image}
              />
            ))}
          </div>
        </main>
      )}
    </>
  );
};

export default Explore;
