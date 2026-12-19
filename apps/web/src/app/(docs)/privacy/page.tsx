import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/site/doc-page";
import { mailto, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What the Squad Six app collects, who can see it, which providers process it, and how to delete your account.",
};

/*
  Every statement here must match what the app does today. Sources: docs/data-integrity.md,
  docs/health-integrations.md, docs/database-schema.md and supabase/migrations/. Change this page in
  the same PR as any change to what the app collects or shows to others.
*/

const contents = [
  { id: "summary", label: "Summary" },
  { id: "collect", label: "What we collect" },
  { id: "visible", label: "Who can see what" },
  { id: "health", label: "Apple Health" },
  { id: "use", label: "How we use it" },
  { id: "processors", label: "Service providers" },
  { id: "website", label: "This website" },
  { id: "keep", label: "Keeping and deleting data" },
  { id: "rights", label: "Your choices and rights" },
  { id: "children", label: "Children" },
  { id: "changes", label: "Changes" },
  { id: "contact", label: "Contact" },
];

export default function PrivacyPage() {
  return (
    <DocPage
      title="Privacy policy"
      intro={
        <p>
          This policy explains what the Squad Six app and this website collect, who can see it, and what you can
          do about it. Squad Six is a fitness app where squads of up to six people record workouts and earn points
          together.
        </p>
      }
      updated={site.policyEffectiveDateLabel}
      contents={contents}
    >
      <h2 id="summary">Summary</h2>
      <ul>
        <li>We collect what the app needs to run squads, record workouts and calculate points.</li>
        <li>
          Other signed-in users can see your display name and the city you chose. Your precise location is never
          shown to anyone else.
        </li>
        <li>Apple Health access is optional and read-only. We store summaries, not raw health samples.</li>
        <li>We do not sell your data, show ads, or track you across other apps and websites.</li>
        <li>You can delete your account in the app, which removes your personal data.</li>
      </ul>

      <h2 id="collect">What we collect</h2>
      <h3>Account</h3>
      <ul>
        <li>
          <strong>Email address and password.</strong> Used to sign you in. Passwords are handled by our
          authentication provider (Supabase Auth) and stored only as a secure hash.
        </li>
      </ul>

      <h3>Profile</h3>
      <ul>
        <li>
          <strong>Display name and city.</strong> You choose your city from a fixed list of cities. Both are shown
          to other signed-in users.
        </li>
        <li>
          <strong>Home time zone.</strong> Used to decide which day, month and season a workout belongs to.
          Private to you.
        </li>
        <li>
          <strong>Weekly goal and onboarding answers.</strong> Your personal weekly workout goal and the answers
          you give during setup (such as your fitness goal, experience, activities and whether you use a
          wearable). Private to you. The weekly goal does not affect points.
        </li>
      </ul>

      <h3>Squads</h3>
      <ul>
        <li>
          <strong>Membership.</strong> Which squad you are in, your role (such as captain), when you joined and
          left, and your join requests.
        </li>
      </ul>

      <h3>Workouts</h3>
      <ul>
        <li>
          <strong>Workout records.</strong> The activity, start and finish times, pauses, active time, any
          strength sets you log (exercise, reps and optional weight), and the points the workout earned with the
          reasons for them.
        </li>
        <li>
          <strong>Squad commitments.</strong> A squad&apos;s weekly expectation, training days, rules and voluntary
          consequence, written by its captain, are visible to anyone signed in so people can read them before joining.
          Your squadmates can see whether you&apos;ve agreed to the latest version. Commitments never affect points, and
          Squad Six never charges, fines or tracks debts for them.
        </li>
        <li>
          <strong>Achievements.</strong> Badges and awards Squad Six gives for workouts that counted (for example
          &ldquo;10 workouts&rdquo;), with the date and the numbers behind each one, and the badge you choose to
          show next to your name. Other athletes can see them unless you turn off &ldquo;Show my
          achievements&rdquo; in Settings. Monthly awards (such as Athlete of the Month) and season championships also
          record the month or season and the city or country they were won in, never anything more precise;
          champions are listed in the Hall of Fame of that city or country unless you hide your achievements. They
          are deleted with your account. A closed season&rsquo;s final standings are kept as they were, so if you
          delete your account your place stays counted, without your name.
        </li>
        <li>
          <strong>Training program settings.</strong> Your answers to the program setup (experience, goal, training
          days, session length, priorities, and any joints you asked us to go easy on), exercises you swapped for
          others, and exercises you told us hurt, with the date. They are used only to build your program, are
          visible only to you, are not medical records, and are deleted with your account.
        </li>
        <li>
          <strong>No location tracking or motion data.</strong> Since December 18, 2026 the app does not record GPS
          routes or steps. Runs, rides and other sports come in from Apple Health instead (see below). Workouts
          recorded with earlier versions of the app may include GPS points and step counts, with the distance and
          steps our server calculated from them. They stay visible to you only and are deleted with your account.
        </li>
        <li>
          <strong>Where you train (optional).</strong> Your training environment (gym, home, outdoors or a mix), up to
          five places you save (a name and a kind, such as &ldquo;Garage gym&rdquo;), and which of them a workout was
          at. Only you can see these. If you turn on the gym check for a place, the app asks for your location
          (only while you use it), saves that place&rsquo;s spot <strong>on your phone only</strong>, and when a
          workout starts takes one reading and compares it there. We receive only whether the check passed, never
          your coordinates. The check doesn&rsquo;t change points. Turn it off or remove the place at any time; the
          rest is deleted with your account.
        </li>
      </ul>

      <h3>Points</h3>
      <ul>
        <li>
          <strong>Points ledger.</strong> Every award or correction of points, the workout it came from, the squad
          you were in at the time, the season, and the scoring-rule version used.
        </li>
        <li>
          <strong>Reviews.</strong> If a workout is flagged as unusual, a reviewer may look at its summary and
          record a decision and reason, which you can see.
        </li>
      </ul>

      <h3>Nutrition (only if you use it)</h3>
      <ul>
        <li>
          <strong>Food diary.</strong> The meals and foods you log, their amounts and nutrients, saved meals, your
          daily targets and the answers you give to set them (such as age, height, weight and activity level), and,
          if you switch them on, water and body-weight entries.
        </li>
        <li>
          <strong>Meal photos.</strong> Photos you take of a meal or a nutrition label, stored privately so only you
          can see them.
        </li>
        <li>
          <strong>Estimates.</strong> When you ask for a photo or description estimate, a record that you made the
          request (used for the daily limit) for 30 days.
        </li>
      </ul>
      <p>Your food diary is private: nobody else can see it, and it never affects points or rankings.</p>

      <h2 id="visible">Who can see what</h2>
      <ul>
        <li>
          <strong>Other signed-in users</strong> can see your display name and city, and the names, cities and
          point totals of squads in the standings.
        </li>
        <li>
          <strong>Your squadmates</strong> can see that you are a member of the squad and your role.
        </li>
        <li>
          <strong>Only you</strong> can see your GPS routes and coordinates, step data, Apple Health summaries,
          time zone, weekly goal, onboarding answers, and your own points ledger. Teammates, feeds and standings
          show your city at most.
        </li>
        <li>
          <strong>Squad Six staff</strong> can access data when needed to run the service, review a flagged
          workout, or answer a request from you.
        </li>
      </ul>
      <p>
        Standings rank squads and, separately, people. The people ranking shows your display name, your city and
        your season points to other signed-in users, and nothing more precise. You can leave it in Settings (turn off Show me in the athlete
        rankings): your points still count for your squad.
      </p>

      <h2 id="health">Apple Health</h2>
      <p>
        Connecting Apple Health is optional. Squad Six asks for permission only when you choose to connect it,
        during setup or later in the app.
      </p>
      <ul>
        <li>
          <strong>What we read:</strong> workouts and heart rate. Access is read-only. Squad Six writes nothing to
          Apple Health.
        </li>
        <li>
          <strong>Why:</strong> to add workouts your watch or another fitness app recorded, and to check workouts
          you record in Squad Six. The app shows the workouts it finds and adds only the ones you choose; after a
          workout you record in the app, it attaches an Apple Health workout from the same time (for example from
          an Apple Watch) as evidence.
        </li>
        <li>
          <strong>What we store:</strong> a summary of each workout you add or that is matched: its start and end time, the app and
          device that recorded it, and, when available, distance, active energy and a heart-rate summary (such as
          average and maximum). We do not store raw heart-rate samples or Apple Health routes.
        </li>
        <li>
          <strong>What we never do:</strong> sell health data, use it for advertising or marketing, share it with
          data brokers, or store it in iCloud.
        </li>
      </ul>
      <p>
        You can turn off access at any time in the iPhone Settings app (Privacy &amp; Security, then Health). The
        app then stops reading new data. Android and Health Connect are not supported yet.
      </p>

      <h2 id="use">How we use your data</h2>
      <ul>
        <li>To create your account and sign you in.</li>
        <li>To run squads: invites, join requests, membership and roles.</li>
        <li>To record workouts and calculate points on our server from the evidence each workout has.</li>
        <li>To show standings for your squad, your city and your country.</li>
        <li>To detect and review unusual workouts and keep standings fair.</li>
        <li>To answer your support requests and keep the service secure.</li>
      </ul>
      <p>
        We do not sell your data, show advertising, use your data to build advertising profiles, or track you
        across other companies&rsquo; apps and websites.
      </p>

      <h2 id="processors">Service providers</h2>
      <p>We use a small number of providers to run Squad Six. They process data only to provide their service to us.</p>
      <ul>
        <li>
          <strong>Supabase</strong>: our database and sign-in provider. Stores your account and all app data
          described above.
        </li>
        <li>
          <strong>Railway</strong>: hosts this website and its server endpoints.
        </li>
        <li>
          <strong>Expo (EAS)</strong>: builds the app and delivers app updates. When the app checks for an update,
          Expo receives technical information such as your IP address and app version, not your account or
          workout data.
        </li>
        <li>
          <strong>Apple</strong>: distributes the app through TestFlight and the App Store. If you send feedback
          or crash reports through TestFlight, Apple shares them with us under its own terms.
        </li>
        <li>
          <strong>Anthropic</strong>: when you ask for a food estimate, the meal photo, label photo or description
          you chose is sent to Anthropic&rsquo;s Claude model to recognise the foods. Your name and account details
          are not sent with it.
        </li>
        <li>
          <strong>Open Food Facts</strong>: when you scan a barcode, the app looks the barcode number up in this
          public food database. Nothing else is sent.
        </li>
        <li>
          <strong>RevenueCat</strong>: will process purchases of the optional Squad Six Nutrition subscription when
          it launches. It is not on sale yet, so no data goes to RevenueCat today. We will update this policy
          before that changes.
        </li>
      </ul>
      <p>
        These providers may process data in countries other than your own, including the United States.
      </p>

      <h2 id="website">This website</h2>
      <p>
        This website does not use advertising, analytics or tracking cookies. Our hosting provider keeps standard
        server logs (such as IP address, browser type and the page requested) for security and troubleshooting.
      </p>
      <p>
        City names come from GeoNames (geonames.org), used under the Creative Commons Attribution 4.0 licence.
      </p>

      <h2 id="keep">Keeping and deleting data</h2>
      <p>
        We keep your data while you have an account. You can delete your account in the app under Settings, then
        Delete account. Deleting your account:
      </p>
      <ul>
        <li>
          removes your sign-in, profile, private settings, workouts, GPS points, step data, Apple Health summaries
          and your food diary, nutrition targets and meal photos;
        </li>
        <li>
          keeps the points already counted for squads, because they are part of other people&rsquo;s standings,
          but removes your name from them so they no longer point to you.
        </li>
      </ul>
      <p>
        Copies held in our providers&rsquo; backups are removed as those backups expire. If you cannot use the app,
        email <a href={mailto("Delete my account")}>{site.contactEmail}</a> from your account&rsquo;s email address and
        we will delete it for you.
      </p>

      <h2 id="rights">Your choices and rights</h2>
      <ul>
        <li>Apple Health and notification permissions can be turned off in your iPhone settings at any time.</li>
        <li>You can correct your display name and city in the app&rsquo;s settings or by emailing us.</li>
        <li>
          You can ask us for a copy of your data, to correct it, or to delete it by emailing{" "}
          <a href={mailto("Privacy request")}>{site.contactEmail}</a>. Depending on where you live, you may have
          further rights under local law; we will honour them.
        </li>
      </ul>

      <h2 id="children">Children</h2>
      <p>
        Squad Six is not meant for children under {site.minimumAge}, and we do not knowingly collect their data.
        If you believe a child under {site.minimumAge} has an account, email us and we will delete it.
      </p>

      <h2 id="changes">Changes to this policy</h2>
      <p>
        When we change what the app collects or who can see it, we update this page and its effective date, and
        we tell you in the app before a significant change takes effect.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions or requests about privacy: <a href={mailto("Privacy question")}>{site.contactEmail}</a>. See also
        our <Link href="/terms">terms of use</Link> and <Link href="/support">support page</Link>.
      </p>
    </DocPage>
  );
}
