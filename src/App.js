import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import VetMenu from "./components/VetMenu";
import OwnerMenu from "./components/OwnerMenu";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Owners from "./pages/Owners";
import Vets from "./pages/Vets";
import Contact from "./pages/Contact";
import LostPets from "./pages/LostPets";
import FoundPetReport from "./pages/FoundPetReport";
import EditProfile from "./pages/EditProfile";
import MyProfile from "./pages/MyProfile";
import EditVetProfile from "./pages/EditVetProfile";
import Register from "./pages/Register";
import Login from "./components/Login";
import PetRecordForm from "./pages/PetRecordForm";
import HealthBooklet_Vet from "./pages/HealthBooklet_Vet";
import HealthBooklet from "./pages/HealthBooklet";
import PetDeclarations from "./pages/PetDeclarations";
import LostPetDeclaration from "./pages/LostPetDeclaration";
import FoundPetDeclaration from "./pages/FoundPetDeclaration";
import VetAppointments from "./pages/VetAppointments";
import OwnerAppointments from "./pages/OwnerAppointments";
import Notifications from "./pages/Notifications";
import VetAppointmentsGathered from "./pages/VetAppointmentsGathered";
import Reviews from "./pages/Reviews";
import SelectVet from "./pages/SelectVet";
import BookAppointment from "./pages/BookAppointment";
import PasswordReset from "./pages/PasswrordReset";
import "./App.css";


function App() {
  return (
    <BrowserRouter>
      <div className="App-layout">
        <Navbar />
        <VetMenu />
        <OwnerMenu />

        <main className="App-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login/>} />
            <Route path="/register" element={<Register/>} />
            <Route path="/password-reset" element={<PasswordReset/>} />
            <Route path="/owners" element={<Owners/>} />
            <Route path="/health-booklet" element={<HealthBooklet/>} />
            <Route path="/vets" element={<Vets/>} />
            <Route path="/contact" element={<Contact/>} />
            <Route path="/lost-pets" element={<LostPets/>} />
            <Route path="/lost-pets/:petId" element={<FoundPetReport/>} />
            <Route path="/pet-declarations" element={<PetDeclarations/>} />
            <Route path="/lost-pet-declaration" element={<LostPetDeclaration/>} />
            <Route path="/found-pet-declaration" element={<FoundPetDeclaration/>} />
            <Route path="/edit-profile" element={<EditProfile/>} />
            <Route path="/my-profile" element={<MyProfile/>} />
            <Route path="/edit-vet-profile" element={<EditVetProfile/>} />
            <Route path="/pet-record" element={<PetRecordForm/>} />
            <Route path="/health-booklet-vet" element={<HealthBooklet_Vet/>} />
            <Route path="/vet-appointments" element={<VetAppointments/>} />
            <Route path="/notifications" element={<Notifications/>} />
            <Route path="/vets-appointments-gathered" element={<VetAppointmentsGathered />} />
            <Route path="/reviews" element={<Reviews/>} />
            <Route path="/reviews/:vetId" element={<Reviews/>} />
            <Route path="/select-vet" element={<SelectVet/>} />
            <Route path="/book-appointment/:vetId" element={<BookAppointment/>} />
            <Route path="/owner-appointments" element={<OwnerAppointments/>} />
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
