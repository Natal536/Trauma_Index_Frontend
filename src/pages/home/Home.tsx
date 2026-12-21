import {
  LuEyeOff,
  LuLayers3,
  LuUsersRound,
} from 'react-icons/lu';
import traumaRipple from '../../assets/images/trauma-ripple-icons.webp';
import styles from './Home.module.css';

const Home = () => {
  return (
    <main className={styles.home}>
      <section className={styles.hero} aria-labelledby='home-title'>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>פוסט־טראומה בחברה הישראלית בעקבות אירועי 7 באוקטובר</p>

          <h1 id='home-title' className={styles.title}>
            <span>הטראומה היא אישית.</span>
            <span>ההשלכות הן של כולנו.</span>
          </h1>

          <p className={styles.lead}>
            לא כל השלכות הטראומה נראות לעין. האתר מרכז נתונים ממקורות שונים, במטרה לשקף
            את התמונה החברתית הרחבה ולהבין כיצד פוסט־טראומה נוגעת בתחומי החיים בחברה
            הישראלית.
          </p>
        </div>

        <div className={styles.visual}>
          <img
            className={styles.illustration}
            src={traumaRipple}
            alt='אדוות במים הממחישות את השפעת הטראומה על הפרט, המשפחה, החינוך, התעסוקה, הבריאות והחברה'
          />
        </div>
      </section>

      <div className={styles.heroWave} aria-hidden='true'>
        <svg viewBox='0 0 1440 180' preserveAspectRatio='none'>
          <path d='M0 58C150 125 294 8 485 66C672 123 829 20 1007 57C1182 94 1309 27 1440 12V180H0Z' />
          <path d='M0 92C176 151 321 45 518 94C712 142 860 61 1040 91C1201 118 1321 67 1440 46V180H0Z' />
          <path d='M0 128C191 164 346 91 546 128C741 164 890 103 1065 126C1226 147 1337 112 1440 91V180H0Z' />
        </svg>
      </div>

      <section className={styles.messages} aria-label='שלושה היבטים של השפעת הטראומה'>
        <article className={styles.message}>
          <LuUsersRound aria-hidden='true' />
          <h2>סוגיה של החברה</h2>
          <p>פוסט־טראומה אינה רק התמודדות אישית; היא נוגעת גם למשפחה, לקהילה ולחברה כולה.</p>
        </article>

        <article className={styles.message}>
          <LuLayers3 aria-hidden='true' />
          <h2>השלכות רחבות</h2>
          <p>השפעות הטראומה עשויות להופיע בתחומי חיים שונים, בהם משפחה, תעסוקה, חינוך ובריאות.</p>
        </article>

        <article className={styles.message}>
          <LuEyeOff aria-hidden='true' />
          <h2>בעיות שקופות</h2>
          <p>ישנן התמודדויות שקשה לזהות מיד, אך הן עשויות להיות חלק מן התמונה החברתית הרחבה.</p>
        </article>

        <div className={styles.bottomWave} aria-hidden='true'>
          <svg viewBox='0 0 1440 210' preserveAspectRatio='none'>
            <path d='M0 119C160 48 292 153 463 98C638 42 780 146 951 92C1121 39 1261 121 1440 62V210H0Z' />
            <path d='M0 169C184 111 333 190 525 146C721 101 878 181 1068 137C1227 100 1337 148 1440 111V210H0Z' />
          </svg>
        </div>
      </section>
    </main>
  );
};

export default Home;
