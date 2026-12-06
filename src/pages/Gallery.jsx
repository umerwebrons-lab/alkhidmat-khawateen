import { Link } from "react-router-dom";
import PhotoGrid from "../components/PhotoGrid.jsx";
import { gallery } from "../data/content.js";

export default function Gallery() {
  return (
    <>
      <section className="section">
        <div className="container">
          <PhotoGrid photos={gallery} />
        </div>
      </section>
    </>
  );
}
