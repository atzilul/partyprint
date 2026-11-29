import type {Metadata} from 'next';
import {PolicyCTA,PolicyFAQ,PolicyLayout,PolicyRibbon,PolicySection,policyIcons} from '../policies/policy-ui';
import '../policies/policies.css';

/** The accessibility statement the regulations ask for: the standard, what was done, what is not covered, how to reach us, and the date. Update STATEMENT_DATE after an accessibility review. */
export const STATEMENT_DATE='2026-11-29';

export const metadata:Metadata={title:'הצהרת נגישות | PARTYPRINT',description:'הצהרת הנגישות של אתר PARTYPRINT: רמת ההתאמה לתקן, מה נבדק ותוקן, מגבלות ידועות, ואיך פונים אלינו בנושא נגישות.',alternates:{canonical:'https://partyprint.co.il/accessibility'}};

const faq=[
  {question:'נתקלתם בבעיה באתר?',answer:'כתבו לנו ב־WhatsApp או במייל, עם כתובת העמוד ותיאור קצר של מה לא עבד ובאיזה דפדפן או מכשיר. נבדוק ונחזור אליכם.'},
  {question:'אפשר להזמין בלי להשתמש בטופס?',answer:'כן. כל הזמנה אפשר להתחיל ולהשלים בשיחת WhatsApp או במייל, כולל הרעיון, הכמות, המידות ואישור העיצוב.'},
  {question:'איך מגדילים את הטקסט?',answer:'האתר נבנה כך שהגדלה של עד 200% בדפדפן (Ctrl ועם סימן פלוס, או צביטה בטלפון) שומרת על התוכן קריא ועל הכפתורים שמישים.'},
];

export default function AccessibilityPage(){const {shield}=policyIcons;return <PolicyLayout>
  <section className="policy-hero"><div className="policy-hero-copy"><span className="seo-kicker">ACCESSIBILITY</span><h1>הצהרת נגישות<br/><span>לכולם, באותו אתר.</span></h1><p>אנחנו רוצים שכל אחד ואחת יוכלו לעיין באתר, להבין את ההצעה ולהזמין חולצות, גם עם קורא מסך, רק עם מקלדת או עם ראייה חלקית. העמוד הזה מתאר מה עשינו, מה עדיין חלקי ואיך פונים אלינו.</p></div><div className="policy-hero-icon" aria-hidden="true"><span>✳</span></div></section>
  <div className="policy-content">
   <PolicyRibbon icon={shield} title="רמת ההתאמה" text="האתר מותאם לדרישות תקן ישראלי 5568, המבוסס על הנחיות WCAG 2.0 ברמה AA, בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות). ההתאמה נבדקת בכלי בדיקה אוטומטיים ובבדיקה ידנית במקלדת ובקורא מסך."/>
   <div className="policy-copy">
    <PolicySection number="01" title="מה עשינו באתר">
     <ul>
      <li>כל העמודים מסודרים בכותרות ובאזורי ניווט, ואפשר לעבור ביניהם עם מקלדת בלבד. קישור ״דילוג לתוכן״ מופיע בלחיצה הראשונה על Tab.</li>
      <li>טופס ההזמנה: לכל שדה יש תווית, הודעות השגיאה מוקראות בקורא מסך, וחלון בחירת המידות נפתח ונסגר גם במקלדת.</li>
      <li>לתמונות יש תיאור מילולי. תמונות קישוט מסומנות כך שקורא מסך מדלג עליהן.</li>
      <li>שפת העמוד מוגדרת (עברית, ובגרסאות המתורגמות ערבית, אנגלית או רוסית), כולל כיוון הקריאה.</li>
      <li>האתר עובד בהגדלה של עד 200%, ומכבד את הגדרת ״הפחתת תנועה״ של מערכת ההפעלה: אנימציות ושורות נעות נעצרות.</li>
      <li>הצבעים של טקסט הקריאה נבדקו לניגודיות מספקת מול הרקע.</li>
     </ul>
    </PolicySection>
    <PolicySection number="02" title="מגבלות ידועות">
     <ul>
      <li>חלק מכותרות הסקשנים בצבע הכתום של המותג מופיעות על רקע בהיר בניגודיות נמוכה מהנדרש. אלה כותרות דקורטיביות גדולות; כל המידע שבהן מופיע גם בטקסט הקריאה שמתחתן.</li>
      <li>תמונות ההדמיה של העיצובים מתוארות במילים באופן כללי. את העיצוב שלכם תראו ותאשרו לפני ההדפסה, ואפשר לקבל תיאור מילולי שלו בשיחה.</li>
      <li>הודעות WhatsApp נפתחות באפליקציה חיצונית, שהנגישות שלה אינה בשליטתנו. אפשר לפנות אלינו גם במייל.</li>
     </ul>
     <p>אנחנו ממשיכים לבדוק ולתקן. אם נתקלתם במכשול שלא מופיע כאן, נשמח לדעת.</p>
    </PolicySection>
    <PolicySection number="03" title="פנייה בנושא נגישות">
     <p>צוות PARTYPRINT מטפל בפניות נגישות. אפשר לכתוב ב־WhatsApp למספר <a href="https://wa.me/972552896236" target="_blank" rel="noopener noreferrer"><span dir="ltr" className="ltr-phone">055 289 6236</span></a> או במייל שמופיע בתחתית כל עמוד. כתבו באיזה עמוד הייתם, מה ניסיתם לעשות ומה לא עבד, ונחזור אליכם עם פתרון או עם דרך חלופית לקבל את השירות.</p>
     <p className="policy-small-note">הצהרה זו עודכנה לאחרונה בתאריך {STATEMENT_DATE.split('-').reverse().join('.')}. היא מתעדכנת אחרי כל שינוי מהותי באתר ולפחות אחת לשנה.</p>
    </PolicySection>
   </div>
   <PolicyCTA title="משהו לא עבד לכם?" text="ספרו לנו איפה נתקעתם. נתקן, ובינתיים נשלים איתכם את ההזמנה בשיחה."/>
   <PolicyFAQ items={faq}/>
  </div>
 </PolicyLayout>}
