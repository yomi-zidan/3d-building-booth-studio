
import Link from "next/link";
import Image from "next/image";
import { booths } from "../app/data/booths";

export default function BoothSelection() {
  return (
    <main className="selection-page">

      <header className="selection-header">
        <div>
          <span className="selection-eyebrow">
            3D DESIGN STUDIO
          </span>

          <h1>Choose Your Booth</h1>

          <p>
            Explore our exhibition booth collection
            and customize your favorite design.
          </p>
        </div>

        <div className="selection-total">
          <span>AVAILABLE DESIGNS</span>
          <strong>03</strong>
        </div>
      </header>

      <section className="booths-section">

        <div className="booths-section-heading">
          <div>
            <h2>Our Booth Collection</h2>
            <p>
              Select a design to start customizing.
            </p>
          </div>

          <span className="collection-label">
            BOOTH COLLECTION
          </span>
        </div>

        <div className="booth-grid">

          {booths.map((booth) => (
            <Link
              href={`/booth/${booth.id}`}
              key={booth.id}
              className="booth-card"
            >

              <div className="booth-card-visual">

                <Image
                  src={booth.image}
                  alt={booth.name}
                  fill
                  sizes="(max-width: 650px) 100vw, (max-width: 1000px) 50vw, 33vw"
                  className="booth-real-image"
                  priority
                />

                <div className="visual-overlay">
                  <span className="visual-category">
                    {booth.category}
                  </span>

                  <span className="visual-number">
                    {booth.number}
                  </span>
                </div>

              </div>

              <div className="booth-card-content">

                <div className="booth-card-title">
                  <div>
                    <span className="booth-index">
                      BOOTH {booth.number}
                    </span>

                    <h3>{booth.name}</h3>
                  </div>

                  <span className="card-arrow">
                    ↗
                  </span>
                </div>

                <p className="booth-description">
                  {booth.description}
                </p>

                <div className="booth-card-details">

                  <div>
                    <span>SIZE</span>
                    <strong>{booth.size}</strong>
                  </div>

                  <div>
                    <span>TYPE</span>
                    <strong>{booth.category}</strong>
                  </div>

                </div>

                <div className="booth-card-action">
                  <span>Customize Booth</span>
                  <span>Explore 3D Model →</span>
                </div>

              </div>

            </Link>
          ))}

        </div>
      </section>

      <footer className="selection-footer">
        <span>3D Booth Configuration Studio</span>
        <span>Interactive Booth Customization</span>
      </footer>

    </main>
  );
}
