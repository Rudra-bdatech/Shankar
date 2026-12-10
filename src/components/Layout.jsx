import Header from "./Header.jsx";
import Footer from "./Footer.jsx";

export default function Layout({ path, children }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header path={path} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
