import { Link } from "react-router-dom";
import "./Home.css";
import GroupCards from "../components/GroupCards";

const Home = () => {
  return (
    <div className="Home-page">
      <section className="Home-hero">
        <div className="Home-hero-content">
          <h1>Τα πάντα για τους μικρούς μας φίλους σε μία πλατφόρμα!</h1>
        </div>
        <div className="Home-hero-image">
          <img 
            src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=800&auto=format&fit=crop" 
            alt="Dog and Cat" 
          />
        </div>
      </section>

      {/* Feature Cards */}
      <GroupCards />
    </div>
  );
};

export default Home;
