import { Link } from "react-router-dom";
import PhotoGrid from "../components/PhotoGrid.jsx";
import { gallery } from "../data/content.js";

export default function Gallery() {
  return (
    <>
      <section className="page-hero">
        <img className="page-hero__photo" src="/images/work/wash/g1.jpg" alt="" />
        <div className="container page-hero__inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> / <span>Gallery</span>
          </div>
          <h1>Gallery</h1>
          <p>
            Moments of dignity, resilience and hope from our work across
            Pakistan.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <PhotoGrid photos={gallery} />
        </div>
      </section>
    </>
  );
}
