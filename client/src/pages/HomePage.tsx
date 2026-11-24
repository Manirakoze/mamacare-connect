import { Link } from 'react-router-dom'
import { ServiceCard } from '../components/ServiceCard'

const services = [
  ['Housekeeping', 'Reliable light cleaning and household tidying.', '⌂'],
  ['Cooking', 'Meal preparation that fits your family’s routine.', '♨'],
  ['Laundry', 'Practical washing, folding, and laundry support.', '◇'],
  ['Childcare', 'Non-medical supervision and everyday family support.', '☼'],
  ['Companionship', 'Warm company and practical new-mother support.', '♡'],
]

export function HomePage() {
  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        <div className="hero__content">
          <p className="eyebrow">Trusted support for growing families</p>
          <h2 id="home-title">A helping hand for the days that need a little more.</h2>
          <p className="hero__lead">
            MamaCare Connect brings families together with verified older women for dependable, non-medical
            household and family support.
          </p>
          <div className="hero__actions">
            <Link className="button button--primary" to="/family/dashboard">
              Find Support
            </Link>
            <Link className="button button--secondary" to="/helper/dashboard">
              Become a Helper
            </Link>
          </div>
          <ul className="trust-list" aria-label="Service principles">
            <li>Verified helpers</li>
            <li>Non-medical support</li>
            <li>Clear hourly rates</li>
          </ul>
        </div>
        <aside className="hero__panel" aria-label="MamaCare Connect promise">
          <div className="hero__emblem" aria-hidden="true">
            MC
          </div>
          <h3>Support with dignity, experience, and care.</h3>
          <p>Designed for families seeking practical help and helpers ready to share their skills.</p>
        </aside>
      </section>
      <section className="section" aria-labelledby="services-title">
        <div className="section-heading">
          <p className="eyebrow">Everyday support</p>
          <h2 id="services-title">Services shaped around real family life</h2>
          <p>Choose practical help for the routines that matter most.</p>
        </div>
        <div className="services-grid">
          {services.map(([title, description, icon]) => (
            <ServiceCard key={title} title={title} description={description} icon={icon} />
          ))}
        </div>
      </section>
      <section className="section section--soft" aria-labelledby="how-title">
        <div className="section-heading">
          <p className="eyebrow">Simple and transparent</p>
          <h2 id="how-title">How it works</h2>
        </div>
        <ol className="steps">
          <li>
            <span>1</span>
            <h3>Tell us what you need</h3>
            <p>Select a service, location, and schedule that suits your family.</p>
          </li>
          <li>
            <span>2</span>
            <h3>Meet verified helpers</h3>
            <p>Compare experience, languages, availability, and clear rates.</p>
          </li>
          <li>
            <span>3</span>
            <h3>Arrange support</h3>
            <p>Request a booking and coordinate the details with confidence.</p>
          </li>
        </ol>
      </section>
      <section className="section safety" aria-labelledby="safety-title">
        <div>
          <p className="eyebrow">Safety first</p>
          <h2 id="safety-title">Verification before visibility</h2>
          <p>
            Only approved helpers may appear in family searches. Identity checks, profile review, clear
            booking boundaries, and private information controls support safer connections.
          </p>
        </div>
        <ul className="safety-list">
          <li>
            <strong>Identity review</strong>
            <span>Verification status is tracked separately from public profile content.</span>
          </li>
          <li>
            <strong>Privacy controls</strong>
            <span>Personal details remain private and are shared only when appropriate.</span>
          </li>
          <li>
            <strong>Clear scope</strong>
            <span>Services are household and family support, not medical care.</span>
          </li>
        </ul>
      </section>
      <section className="closing-cta">
        <div>
          <p className="eyebrow">Ready to connect?</p>
          <h2>Find practical support or share your experience.</h2>
        </div>
        <div className="hero__actions">
          <Link className="button button--primary" to="/family/dashboard">
            Find Support
          </Link>
          <Link className="button button--light" to="/helper/dashboard">
            Become a Helper
          </Link>
        </div>
      </section>
    </>
  )
}
