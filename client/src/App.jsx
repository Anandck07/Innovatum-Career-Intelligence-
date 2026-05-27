import { useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import SideNav from "./components/SideNav";
import Footer from "./components/Footer";
import PageTransition from "./components/PageTransition";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Courses from "./pages/Courses";
import CourseDetails from "./pages/CourseDetails";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Careers from "./pages/Careers";
import SuccessStories from "./pages/SuccessStories";
import WhyInnoovatum from "./pages/WhyInnoovatum";
import FAQ from "./pages/FAQ";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import QuizPage from "./pages/QuizPage";
import CodeUniverse from "./pages/CodeUniverse";
import AiChatWidget from "./components/AiChatWidget";
import InterviewPrep from "./pages/InterviewPrep";
import Assignment from "./pages/Assignment";
import AdminPanel from "./pages/AdminPanel";
import LearningGames from "./pages/LearningGames";
import Workshops from "./pages/Workshops";
import WorkshopDetail from "./pages/WorkshopDetail";
import CompleteProfile from "./pages/CompleteProfile";

const noSidebarPaths = ["/", "/login", "/register", "/forgot-password", "/live", "/complete-profile"];

const App = () => {
  const [sideOpen, setSideOpen] = useState(false);
  const { pathname } = useLocation();
  const showSidebar = !noSidebarPaths.some(p => pathname === p || pathname.startsWith(p + "/"));

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onToggleSidebar={() => setSideOpen((p) => !p)} showSidebarToggle={showSidebar} sideOpen={sideOpen} />

      {showSidebar && (
        <SideNav open={sideOpen} onClose={() => setSideOpen(false)} />
      )}

      <main
        id="main-content"
        className={`flex-1 transition-all duration-300 ${
          showSidebar && sideOpen ? "md:ml-60" : ""
        }`}
      >
        <div className={showSidebar ? "p-4 sm:p-6 lg:p-8" : ""}>
          <PageTransition>
            <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/courses/:id" element={<CourseDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/assignments" element={<ProtectedRoute><Assignment /></ProtectedRoute>} />
            <Route path="/careers" element={<ProtectedRoute><Careers /></ProtectedRoute>} />
            <Route path="/workshops" element={<Workshops />} />
            <Route path="/workshops/:id" element={<WorkshopDetail />} />
            <Route path="/success-stories" element={<ProtectedRoute><SuccessStories /></ProtectedRoute>} />
            <Route path="/why-innoovatum" element={<WhyInnoovatum />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/code-universe" element={<ProtectedRoute><CodeUniverse /></ProtectedRoute>} />
            <Route path="/interview-prep" element={<ProtectedRoute><InterviewPrep /></ProtectedRoute>} />
            <Route path="/learning-games" element={<ProtectedRoute><LearningGames /></ProtectedRoute>} />
            <Route path="/complete-profile" element={<ProtectedRoute><CompleteProfile /></ProtectedRoute>} />
            {/* <Route path="/live/:workshopId" element={<ProtectedRoute><LiveSession /></ProtectedRoute>} /> */}
            <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminPanel /></ProtectedRoute>} />
            <Route
              path="/courses/:id/quiz"
              element={
                <ProtectedRoute roles={["student", "admin"]}>
                  <QuizPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </PageTransition>
        </div>
      </main>

      <div className={`transition-all duration-300 ${showSidebar && sideOpen ? "md:ml-60" : ""}`}>
        <Footer />
      </div>

      <AiChatWidget />
    </div>
  );
};

export default App;
