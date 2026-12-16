import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import Spinner from 'react-bootstrap/Spinner';
import './App.css';
import Header from './Components/Header';
import Footer from './Components/Footer';
import Home from './Components/Home';
import NotFound from './Components/NotFound';
import ScrollToTop from './Components/common/ScrollToTop';
import { ToastProvider } from './Components/common/Toast';

// Tool pages are code-split so the home page loads fast
// (jsPDF, gifshot and the compression library are only fetched when needed).
const JpgToWebp = lazy(() => import('./Components/JpgToWebp'));
const ConvertText = lazy(() => import('./Components/ConvertText'));
const ImgToPdf = lazy(() => import('./Components/ImgToPdf'));
const ImageToGif = lazy(() => import('./Components/ImageToGif'));
const ImagesCompressor = lazy(() => import('./Components/ImagesCompressor'));
const QrGenerator = lazy(() => import('./Components/QrGenerator'));
const UrlShortener = lazy(() => import('./Components/UrlShortener'));
const DocToPdf = lazy(() => import('./Components/DocToPdf'));
const PdfToDoc = lazy(() => import('./Components/PdfToDoc'));

const PageLoader = () => (
  <div className="page-loader">
    <Spinner animation="border" variant="warning" role="status">
      <span className="visually-hidden">Loading…</span>
    </Spinner>
  </div>
);

function App({ router: RouterComponent = Router, routerProps }) {
  return (
    <ToastProvider>
      <RouterComponent {...(routerProps || { basename: process.env.PUBLIC_URL })}>
        <div className="App d-flex flex-column min-vh-100">
          <Header />
          <main className="flex-grow-1">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/jpgtowebp" element={<JpgToWebp />} />
                <Route path="/converttext" element={<ConvertText />} />
                <Route path="/imgtopdf" element={<ImgToPdf />} />
                <Route path="/imagetogif" element={<ImageToGif />} />
                <Route path="/imagescompressor" element={<ImagesCompressor />} />
                {/* "Others" menu */}
                <Route path="/qrgenerator" element={<QrGenerator />} />
                <Route path="/urlshortener" element={<UrlShortener />} />
                <Route path="/doctopdf" element={<DocToPdf />} />
                <Route path="/pdftodoc" element={<PdfToDoc />} />
                {/* Old footer link pointed here */}
                <Route path="/convert" element={<Navigate to="/converttext" replace />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <ScrollToTop />
        </div>
      </RouterComponent>
    </ToastProvider>
  );
}

export default App;
