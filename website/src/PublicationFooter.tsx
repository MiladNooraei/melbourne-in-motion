import { REPO, SNAPSHOT_DATE } from "./methods-data";
import "./closing.css";
export default function PublicationFooter() {
  return (
    <footer id="closing" className="publication-footer">
      <span className="eyebrow">
        THE CITY KEEPS MOVING. THIS IS ONE CAREFULLY MEASURED SNAPSHOT.
      </span>
      <a
        className="footer-title"
        href="#intro"
        aria-label="Melbourne in Motion — back to top"
      >
        Melbourne in Motion<span aria-hidden="true">↑</span>
      </a>
      <p>Discovering the Hidden Rhythm of a City</p>
      <p className="closing-editorial">
        Different hours. Different streets. A clearer picture of movement—when
        the gaps and limits stay in view.
      </p>
      <div className="closing-credits">
        <div>
          <span>Frozen snapshot: {SNAPSHOT_DATE}.</span>
        </div>
        <nav aria-label="Publication links">
          <a href="https://miladnooraei.github.io/milad-portfolio/">
            Portfolio ↗
          </a>
          <a href={REPO}>GitHub ↗</a>
        </nav>
      </div>
    </footer>
  );
}
